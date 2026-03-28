import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Cpu, X, Copy, CheckCircle, RefreshCw, MapPin, Activity, ShieldCheck, Info, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import socket from '../lib/socket';

export default function BiometricDevices() {
  const { token } = useAuth();
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    device_id: '',
    device_name: '',
    device_ip: '',
    location: '',
    status: 'Offline'
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchDevices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/biometric/devices', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setDevices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();

    socket.on('deviceOnline', fetchDevices);
    socket.on('deviceOffline', fetchDevices);

    return () => {
      socket.off('deviceOnline');
      socket.off('deviceOffline');
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const url = editingDevice ? `/api/biometric/devices/${editingDevice.id}` : '/api/biometric/devices';
    const method = editingDevice ? 'PUT' : 'POST';
    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (res.ok) {
        fetchDevices();
        setIsModalOpen(false);
        setEditingDevice(null);
        setFormData({ device_id: '', device_name: '', device_ip: '', location: '', status: 'Offline' });
      } else {
        setError(data.message || 'Failed to save device');
      }
    } catch (err) {
      console.error(err);
      setError('A network error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(text);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleConnect = async (deviceId: number) => {
    try {
      const res = await fetch(`/api/biometric/devices/${deviceId}/connect`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        fetchDevices();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to connect to device');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to device');
    }
  };

  const handleSyncLogs = async (deviceId: number) => {
    try {
      const res = await fetch(`/api/biometric/devices/${deviceId}/sync-logs`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Successfully synced ${data.logsProcessed} logs!`);
        fetchDevices();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to sync logs');
      }
    } catch (err) {
      console.error(err);
      alert('Error syncing logs');
    }
  };

  const toggleDeviceStatus = async (device: any) => {
    const newStatus = device.status === 'Disabled' ? 'Offline' : 'Disabled';
    try {
      const res = await fetch(`/api/biometric/devices/${device.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...device, status: newStatus })
      });
      if (res.ok) {
        fetchDevices();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const testConnection = async (deviceId: number) => {
    try {
      const res = await fetch(`/api/biometric/devices/${deviceId}/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Connection successful!');
        fetchDevices();
      } else {
        alert(data.message || 'Connection failed');
      }
    } catch (err) {
      console.error(err);
      alert('Error testing connection');
    }
  };

  const handleDelete = async (deviceId: number, deviceName: string) => {
    if (!window.confirm(`Are you sure you want to delete device "${deviceName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/biometric/devices/${deviceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        fetchDevices();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete device');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting device');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Biometric Devices</h1>
          <p className="text-slate-500 mt-1">Manage and monitor attendance hardware integration.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              devices.forEach(d => d.status === 'Offline' && handleConnect(d.id));
            }}
            className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 bg-white shadow-sm"
            title="Reconnect All"
          >
            <Activity size={20} />
          </button>
          <button 
            onClick={fetchDevices}
            className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 bg-white shadow-sm"
            title="Refresh Devices"
          >
            <RefreshCw size={20} className={cn(loading && "animate-spin")} />
          </button>
          <button 
            onClick={() => {
              setEditingDevice(null);
              setFormData({ device_id: '', device_name: '', device_ip: '', location: '', status: 'Offline' });
              setIsModalOpen(true);
            }}
            className="bg-[#FFC107] hover:bg-[#FFB300] text-slate-900 font-semibold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-sm shadow-yellow-200"
          >
            <Plus size={20} />
            <span>Register Device</span>
          </button>
        </div>
      </div>

      {/* Setup Guide */}
      <div className="bg-[#1E293B] text-white p-8 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#FFC107]/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
        <div className="relative z-10">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Info className="text-[#FFC107]" />
            Device Setup & Sync Flow
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <div className="w-8 h-8 bg-[#FFC107] text-[#1E293B] rounded-full flex items-center justify-center font-bold">1</div>
              <p className="font-bold">Register Device</p>
              <p className="text-sm text-slate-400">Add your device IP and port. Ensure it's reachable on your local network.</p>
            </div>
            <div className="space-y-2">
              <div className="w-8 h-8 bg-[#FFC107] text-[#1E293B] rounded-full flex items-center justify-center font-bold">2</div>
              <p className="font-bold">Connect Live</p>
              <p className="text-sm text-slate-400">Click "Connect" on the device card. Status must be <span className="text-green-400 font-bold">ONLINE</span> to sync data.</p>
            </div>
            <div className="space-y-2">
              <div className="w-8 h-8 bg-[#FFC107] text-[#1E293B] rounded-full flex items-center justify-center font-bold">3</div>
              <p className="font-bold">Sync Workers</p>
              <p className="text-sm text-slate-400">Go to the <b>Workers</b> page and use the "Sync to Device" button for each worker.</p>
            </div>
          </div>
        </div>
      </div>

      {loading && devices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="w-12 h-12 border-4 border-slate-100 border-t-[#FFC107] rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 font-medium">Fetching devices...</p>
        </div>
      ) : devices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm text-center px-6">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-4">
            <Cpu size={32} />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No devices registered</h3>
          <p className="text-slate-500 mt-1 max-w-xs">Connect your biometric hardware to start tracking attendance automatically.</p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-6 text-[#FFC107] font-semibold hover:underline"
          >
            Register your first device
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices.map((device, index) => (
            <motion.div 
              key={device.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white border border-slate-200 p-6 rounded-3xl hover:shadow-xl hover:shadow-slate-200/50 transition-all group relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex gap-2">
                  <div className="p-3 bg-slate-50 rounded-2xl text-slate-600 group-hover:bg-[#FFC107] group-hover:text-slate-900 transition-colors">
                    <Cpu size={24} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <button 
                      onClick={() => {
                        setEditingDevice(device);
                        setFormData({
                          device_id: device.device_id,
                          device_name: device.device_name,
                          device_ip: device.device_ip,
                          location: device.location,
                          status: device.status
                        });
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-[#FFC107] hover:bg-yellow-50 rounded-lg transition-all"
                      title="Edit Device"
                    >
                      <RefreshCw size={14} />
                    </button>
                    <button 
                      onClick={() => toggleDeviceStatus(device)}
                      className={cn(
                        "p-1.5 rounded-lg transition-all",
                        device.status === 'Disabled' ? "text-green-500 hover:bg-green-50" : "text-rose-500 hover:bg-rose-50"
                      )}
                      title={device.status === 'Disabled' ? "Enable Device" : "Disable Device"}
                    >
                      <Activity size={14} />
                    </button>
                    <button 
                      onClick={() => handleDelete(device.id, device.device_name)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      title="Delete Device"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider",
                    device.status === 'Online' 
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                      : device.status === 'Disabled'
                      ? "bg-slate-100 text-slate-500 border border-slate-200"
                      : "bg-rose-50 text-rose-600 border border-rose-100 cursor-pointer hover:bg-rose-100 transition-colors"
                  )}
                  onClick={() => device.status === 'Offline' && handleConnect(device.id)}
                  title={device.status === 'Offline' ? "Click to connect" : ""}
                  >
                    <span className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      device.status === 'Online' ? "bg-emerald-500 animate-pulse" : 
                      device.status === 'Disabled' ? "bg-slate-400" : "bg-rose-500"
                    )}></span>
                    {device.status}
                  </div>
                  <button 
                    onClick={() => testConnection(device.id)}
                    className="text-[10px] font-bold text-blue-500 hover:underline"
                  >
                    Test Connection
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#FFC107] transition-colors">{device.device_name}</h3>
                <p className="text-slate-400 text-sm font-mono uppercase tracking-tight">
                  ID: {device.device_id}
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Activity size={14} />
                    <span>IP Address</span>
                  </div>
                  <span className="font-medium text-slate-700">{device.device_ip || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-slate-500">
                    <MapPin size={14} />
                    <span>Location</span>
                  </div>
                  <span className="font-medium text-slate-700">{device.location || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-slate-500">
                    <RefreshCw size={14} />
                    <span>Last Sync</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-700">
                      {device.last_sync ? new Date(device.last_sync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Never'}
                    </span>
                    {device.status === 'Online' && (
                      <button 
                        onClick={() => handleSyncLogs(device.id)}
                        className="p-1 text-[#FFC107] hover:bg-yellow-50 rounded transition-colors"
                        title="Sync Logs Now"
                      >
                        <RefreshCw size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-slate-400 font-bold">
                    <ShieldCheck size={12} />
                    <span>API Access Token</span>
                  </div>
                  <button 
                    onClick={() => copyToClipboard(device.api_token)}
                    className="text-slate-400 hover:text-slate-900 transition-colors p-1"
                    title="Copy Token"
                  >
                    {copiedToken === device.api_token ? <CheckCircle size={16} className="text-emerald-500" /> : <Copy size={16} />}
                  </button>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 group-hover:border-[#FFC107]/20 transition-colors">
                  <code className="text-[11px] text-slate-600 break-all font-mono leading-relaxed">
                    {device.api_token}
                  </code>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Register Device Modal */}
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
                  <h3 className="text-xl font-bold text-slate-900">{editingDevice ? 'Edit Device' : 'Register Device'}</h3>
                  <p className="text-sm text-slate-500 mt-1">{editingDevice ? 'Update device details.' : 'Add a new biometric scanner to the system.'}</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)} 
                  className="p-2 text-slate-400 hover:text-slate-900 hover:bg-white rounded-xl transition-all shadow-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                {error && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-2">
                    <Activity size={16} />
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Device ID</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. SCANNER-01"
                      value={formData.device_id}
                      onChange={(e) => setFormData({...formData, device_id: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Device Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Main Entrance Scanner"
                      value={formData.device_name}
                      onChange={(e) => setFormData({...formData, device_name: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700 ml-1">IP Address</label>
                      <input 
                        type="text" 
                        placeholder="192.168.1.100"
                        value={formData.device_ip}
                        onChange={(e) => setFormData({...formData, device_ip: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700 ml-1">Location</label>
                      <input 
                        type="text" 
                        placeholder="Site A - Gate 1"
                        value={formData.location}
                        onChange={(e) => setFormData({...formData, location: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all placeholder:text-slate-400"
                      />
                    </div>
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
                    disabled={submitting}
                    className="flex-1 bg-[#FFC107] hover:bg-[#FFB300] disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-bold py-4 rounded-2xl transition-all shadow-lg shadow-yellow-100"
                  >
                    {submitting ? 'Saving...' : editingDevice ? 'Update Device' : 'Register Device'}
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
