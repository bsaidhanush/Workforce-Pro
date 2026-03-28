import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit2, Search, X, MapPin, Building2, MoreVertical, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import socket from '../lib/socket';

export default function Sites() {
  const { token } = useAuth();
  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    site_name: '',
    location: '',
    client_name: '',
    status: 'Active'
  });

  const fetchSites = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sites', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSites(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSites();

    socket.on('siteAdded', fetchSites);
    socket.on('siteUpdated', fetchSites);
    socket.on('siteDeleted', fetchSites);

    return () => {
      socket.off('siteAdded');
      socket.off('siteUpdated');
      socket.off('siteDeleted');
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingSite ? `/api/sites/${editingSite.id}` : '/api/sites';
    const method = editingSite ? 'PUT' : 'POST';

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
        fetchSites();
        setIsModalOpen(false);
        setEditingSite(null);
        setFormData({ site_name: '', location: '', client_name: '', status: 'Active' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (site: any) => {
    setEditingSite(site);
    setFormData({
      site_name: site.site_name,
      location: site.location || '',
      client_name: site.client_name || '',
      status: site.status
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete site "${name}"? This action cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/sites/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchSites();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete site');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredSites = sites.filter(site => 
    site.site_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    site.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    site.client_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Project Sites</h1>
          <p className="text-slate-500 mt-1">Manage construction sites and project locations.</p>
        </div>
        <button 
          onClick={() => {
            setEditingSite(null);
            setFormData({ site_name: '', location: '', client_name: '', status: 'Active' });
            setIsModalOpen(true);
          }}
          className="bg-[#FFC107] hover:bg-[#FFB300] text-slate-900 font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-sm shadow-yellow-200"
        >
          <Plus size={20} />
          <span>Add New Site</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by site name, location, or client..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-12 pr-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
          />
        </div>
      </div>

      {/* Sites Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200">
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Site Details</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Location</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Client</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-2 border-slate-200 border-t-[#FFC107] rounded-full animate-spin"></div>
                      <p className="text-sm text-slate-500 font-medium">Loading sites...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredSites.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-2">
                        <MapPin size={24} />
                      </div>
                      <p className="text-slate-900 font-bold">No sites found</p>
                      <p className="text-sm text-slate-500">Try adjusting your search or add a new site.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSites.map((site) => (
                  <tr key={site.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 group-hover:bg-[#FFC107] group-hover:text-slate-900 transition-colors">
                          <Building2 size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{site.site_name}</p>
                          <p className="text-[11px] text-slate-400 font-mono uppercase tracking-tight">ID: SITE-{site.id.toString().padStart(3, '0')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <MapPin size={14} className="text-slate-400" />
                        <span>{site.location || 'Not specified'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-slate-700">{site.client_name || 'N/A'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        site.status === 'Active' 
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      )}>
                        <span className={cn("w-1.5 h-1.5 rounded-full", site.status === 'Active' ? "bg-emerald-500" : "bg-slate-400")}></span>
                        {site.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleEdit(site)}
                          className="p-2 text-slate-400 hover:text-[#FFC107] hover:bg-yellow-50 rounded-lg transition-all"
                          title="Edit Site"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(site.id, site.site_name)}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          title="Delete Site"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Placeholder */}
        <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-200 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">
            Showing <span className="text-slate-900 font-bold">{filteredSites.length}</span> of <span className="text-slate-900 font-bold">{sites.length}</span> sites
          </p>
          <div className="flex gap-2">
            <button className="p-2 text-slate-400 hover:text-slate-900 disabled:opacity-30" disabled><ChevronLeft size={18} /></button>
            <button className="p-2 text-slate-400 hover:text-slate-900 disabled:opacity-30" disabled><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden relative z-10"
            >
              <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{editingSite ? 'Edit Site' : 'Add New Site'}</h3>
                  <p className="text-sm text-slate-500 mt-1">Enter the details for the project location.</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)} 
                  className="p-2 text-slate-400 hover:text-slate-900 hover:bg-white rounded-xl transition-all shadow-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Site Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Hyderabad Metro Phase 2"
                      value={formData.site_name}
                      onChange={(e) => setFormData({...formData, site_name: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Location</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Jubilee Hills, Hyderabad"
                      value={formData.location}
                      onChange={(e) => setFormData({...formData, location: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Client Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. L&T Construction"
                      value={formData.client_name}
                      onChange={(e) => setFormData({...formData, client_name: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Status</label>
                    <select 
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-4 rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-[#FFC107] hover:bg-[#FFB300] text-slate-900 font-bold py-4 rounded-2xl transition-all shadow-lg shadow-yellow-100"
                  >
                    {editingSite ? 'Update Site' : 'Create Site'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
