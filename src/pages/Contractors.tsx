import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Edit2, 
  Power, 
  PowerOff, 
  Search, 
  X, 
  Filter, 
  MoreVertical, 
  Mail, 
  Phone, 
  MapPin,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2
} from 'lucide-react';
import { cn } from '../lib/utils';
import socket from '../lib/socket';

export default function Contractors() {
  const { token } = useAuth();
  const [contractors, setContractors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContractor, setEditingContractor] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    contractor_name: '',
    contractor_code: '',
    phone: '',
    status: 'Active'
  });

  const fetchContractors = async () => {
    try {
      const res = await fetch('/api/contractors', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setContractors(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContractors();

    socket.on('contractorAdded', fetchContractors);
    socket.on('contractorActivated', fetchContractors);
    socket.on('contractorDeactivated', fetchContractors);
    socket.on('contractorDeleted', fetchContractors);

    return () => {
      socket.off('contractorAdded');
      socket.off('contractorActivated');
      socket.off('contractorDeactivated');
      socket.off('contractorDeleted');
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingContractor ? `/api/contractors/${editingContractor.id}` : '/api/contractors';
    const method = editingContractor ? 'PUT' : 'POST';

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
        fetchContractors();
        setIsModalOpen(false);
        setEditingContractor(null);
        setFormData({ contractor_name: '', contractor_code: '', phone: '', status: 'Active' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStatus = async (contractor: any) => {
    const newStatus = contractor.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await fetch(`/api/contractors/${contractor.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...contractor, status: newStatus })
      });
      fetchContractors();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete contractor "${name}"? This action cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/contractors/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchContractors();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete contractor');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredContractors = contractors.filter(c => 
    c.contractor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.contractor_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-[#FFC107]/20 border-t-[#FFC107] rounded-full animate-spin"></div>
        <p className="text-[#6B7280] font-medium animate-pulse">Loading contractors...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight">Contractors</h2>
          <p className="text-[#6B7280] mt-1 font-medium">Manage your construction partners and their status.</p>
        </div>
        <button 
          onClick={() => {
            setEditingContractor(null);
            setFormData({ contractor_name: '', contractor_code: '', phone: '', status: 'Active' });
            setIsModalOpen(true);
          }}
          className="bg-[#FFC107] hover:bg-[#FFB300] text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-yellow-400/20"
        >
          <Plus size={20} />
          <span>Add Contractor</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white border border-[#E5E7EB] p-4 rounded-2xl flex flex-col md:flex-row items-center gap-4 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" size={18} />
          <input 
            type="text" 
            placeholder="Search by name, company, or email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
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
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Contractor Details</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Code</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Phone</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredContractors.map((contractor) => (
                <tr key={contractor.id} className="hover:bg-[#F8FAFC]/50 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-[#1E293B] font-bold border border-gray-200">
                        {contractor.contractor_name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-[#111827]">{contractor.contractor_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <p className="text-sm font-semibold text-[#1E293B]">{contractor.contractor_code}</p>
                  </td>
                  <td className="px-8 py-5">
                    <p className="text-sm text-[#1E293B] flex items-center gap-2">
                      <Phone size={14} className="text-[#6B7280]" />
                      {contractor.phone || 'N/A'}
                    </p>
                  </td>
                  <td className="px-8 py-5">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                      contractor.status === 'Active' 
                        ? "bg-green-50 text-green-600 border-green-100" 
                        : "bg-red-50 text-red-600 border-red-100"
                    )}>
                      {contractor.status}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => {
                          setEditingContractor(contractor);
                          setFormData(contractor);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-[#6B7280] hover:text-[#FFC107] hover:bg-yellow-50 rounded-lg transition-all"
                        title="Edit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => toggleStatus(contractor)}
                        className={cn(
                          "p-2 rounded-lg transition-all",
                          contractor.status === 'Active' 
                            ? "text-[#6B7280] hover:text-red-500 hover:bg-red-50" 
                            : "text-[#6B7280] hover:text-green-500 hover:bg-green-50"
                        )}
                        title={contractor.status === 'Active' ? 'Deactivate' : 'Activate'}
                      >
                        {contractor.status === 'Active' ? <PowerOff size={18} /> : <Power size={18} />}
                      </button>
                      <button 
                        onClick={() => handleDelete(contractor.id, contractor.contractor_name)}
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
            Showing <span className="text-[#111827] font-bold">{filteredContractors.length}</span> contractors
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
                <h3 className="text-xl font-bold text-[#111827]">{editingContractor ? 'Edit Contractor' : 'Add New Contractor'}</h3>
                <p className="text-sm text-[#6B7280] mt-1">Fill in the details below to {editingContractor ? 'update' : 'create'} a contractor.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-[#6B7280] hover:bg-gray-200 rounded-xl transition-all">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Contractor Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. John Doe"
                    value={formData.contractor_name}
                    onChange={(e) => setFormData({...formData, contractor_name: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Contractor Code</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. CONT-001"
                    value={formData.contractor_code}
                    onChange={(e) => setFormData({...formData, contractor_code: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Phone Number</label>
                  <input 
                    type="text" 
                    placeholder="+91 0000000000"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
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
                  {editingContractor ? 'Update Contractor' : 'Create Contractor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
