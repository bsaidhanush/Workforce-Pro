import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Lock, User, ShieldCheck, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (res.ok) {
        login(data.token, data.user);
        navigate('/');
      } else {
        setError(data.message || 'Invalid credentials. Please try again.');
      }
    } catch (err) {
      setError('Connection error. Please check your network.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row overflow-hidden font-sans">
      {/* Left Side - Branding & Info (Hidden on small screens) */}
      <div className="hidden md:flex md:w-1/2 bg-[#1E293B] p-12 flex-col justify-between relative overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-[#FFC107]/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-[-5%] left-[-5%] w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 bg-[#FFC107] rounded-xl flex items-center justify-center shadow-lg shadow-yellow-400/20">
              <span className="text-white font-bold text-2xl">Y</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">YELLOWSPOT</h1>
          </div>
          
          <div className="max-w-md">
            <h2 className="text-4xl lg:text-5xl font-bold text-white leading-tight mb-6">
              Manage your workforce with <span className="text-[#FFC107]">precision.</span>
            </h2>
            <p className="text-slate-400 text-lg leading-relaxed">
              The complete enterprise solution for contractor management, real-time attendance tracking, and operational analytics.
            </p>
          </div>
        </div>

        <div className="relative z-10">
          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-white font-bold text-2xl mb-1">10k+</p>
              <p className="text-slate-500 text-sm uppercase tracking-wider font-semibold">Workers Tracked</p>
            </div>
            <div>
              <p className="text-white font-bold text-2xl mb-1">500+</p>
              <p className="text-slate-500 text-sm uppercase tracking-wider font-semibold">Active Sites</p>
            </div>
          </div>
          <div className="mt-12 pt-12 border-t border-slate-800 flex items-center gap-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-[#1E293B] bg-slate-700 overflow-hidden">
                  <img src={`https://picsum.photos/seed/user${i}/100/100`} alt="User" referrerPolicy="no-referrer" />
                </div>
              ))}
            </div>
            <p className="text-slate-400 text-sm font-medium">Trusted by leading construction firms.</p>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="md:hidden flex items-center gap-3 mb-12 justify-center">
            <div className="w-10 h-10 bg-[#FFC107] rounded-xl flex items-center justify-center shadow-lg shadow-yellow-400/20">
              <span className="text-white font-bold text-2xl">Y</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">YELLOWSPOT</h1>
          </div>

          <div className="bg-white border border-slate-200 p-8 md:p-10 rounded-[40px] shadow-xl shadow-slate-200/50">
            <div className="mb-10">
              <h2 className="text-3xl font-bold text-slate-900">Welcome back</h2>
              <p className="text-slate-500 mt-2">Enter your credentials to access your dashboard.</p>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Username</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#FFC107] transition-colors">
                    <User size={20} />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] transition-all placeholder:text-slate-400"
                    placeholder="Enter your username"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-sm font-semibold text-slate-700">Password</label>
                  <button type="button" className="text-xs font-bold text-[#FFC107] hover:underline">Forgot Password?</button>
                </div>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#FFC107] transition-colors">
                    <Lock size={20} />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] transition-all placeholder:text-slate-400"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-rose-50 border border-rose-100 text-rose-600 text-sm p-4 rounded-2xl flex items-center gap-3"
                >
                  <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                  {error}
                </motion.div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FFC107] hover:bg-[#FFB300] text-slate-900 font-bold py-4 rounded-2xl transition-all shadow-lg shadow-yellow-100 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-slate-900/20 border-t-slate-900 rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Sign In to Dashboard</span>
                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-10 pt-8 border-t border-slate-100 flex items-center justify-center gap-2 text-slate-400 text-sm">
              <ShieldCheck size={16} />
              <span>Secure enterprise-grade encryption</span>
            </div>
          </div>
          
          <p className="text-center text-slate-400 text-xs mt-12 font-medium">
            &copy; 2026 Yellowspot Systems. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
