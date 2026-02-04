import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { 
  Language, 
  User, 
  UserRole, 
  Appointment, 
  AppointmentStatus, 
  HealthStatus,
  Message
} from './types';
import { LANGUAGES, UI_STRINGS, DOCTORS } from './constants';
import PatientPortal from './components/PatientPortal';
import DoctorPortal from './components/DoctorPortal';

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('mediq_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    const saved = localStorage.getItem('mediq_appointments');
    return saved ? JSON.parse(saved) : [];
  });
  const [aiStatus, setAiStatus] = useState<'connected' | 'error' | 'checking'>('checking');

  useEffect(() => {
    localStorage.setItem('mediq_user', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('mediq_appointments', JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    // Check AI status
    if (process.env.API_KEY) {
      setAiStatus('connected');
    } else {
      setAiStatus('error');
    }
  }, []);

  const strings = UI_STRINGS[language];

  const login = (role: UserRole, data: { name: string; phone?: string; username?: string }) => {
    const newUser: User = {
      id: role === UserRole.PATIENT ? (data.phone || Math.random().toString(36)) : data.username!,
      name: data.name,
      phone: data.phone,
      username: data.username,
      role
    };
    setUser(newUser);
  };

  const logout = () => {
    setUser(null);
  };

  const addAppointment = (apt: Appointment) => {
    setAppointments(prev => [...prev, apt]);
  };

  const updateAppointment = (id: string, updates: Partial<Appointment>) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
  };

  const addMessage = (appointmentId: string, message: Message) => {
    setAppointments(prev => prev.map(a => 
      a.id === appointmentId ? { ...a, messages: [...a.messages, message] } : a
    ));
  };

  return (
    <Router>
      <div className={`min-h-screen transition-colors duration-500 ${user?.role === UserRole.DOCTOR ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
        {/* Navigation */}
        <nav className={`sticky top-0 z-50 px-6 py-4 flex items-center justify-between transition-all duration-500 ${
          user?.role === UserRole.DOCTOR ? 'glass-dark border-b border-white/5' : 'glass border-b border-black/5'
        }`}>
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-[1.25rem] flex items-center justify-center font-black text-2xl shadow-xl transform transition-transform hover:scale-105 active:scale-95 ${
              user?.role === UserRole.DOCTOR ? 'bg-indigo-600 text-white' : 'bg-blue-600 text-white'
            }`}>
              M
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-extrabold tracking-tight leading-none">{strings.appName}</h1>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-[10px] uppercase tracking-[0.2em] opacity-50 font-black">{strings.tagline}</p>
                <div className="flex items-center gap-1.5 ml-1">
                  <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                    aiStatus === 'connected' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 
                    aiStatus === 'error' ? 'bg-rose-500' : 'bg-amber-500'
                  }`} />
                  <span className="text-[8px] font-black uppercase tracking-tighter opacity-40">AI {aiStatus}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative group">
              <select 
                value={language} 
                onChange={(e) => setLanguage(e.target.value as Language)}
                className={`text-xs font-black uppercase tracking-widest pl-4 pr-10 py-2.5 rounded-2xl border transition-all cursor-pointer appearance-none ${
                  user?.role === UserRole.DOCTOR 
                    ? 'bg-slate-800 border-slate-700 text-slate-200 focus:ring-2 focus:ring-indigo-500' 
                    : 'bg-white border-slate-200 text-slate-600 focus:ring-2 focus:ring-blue-500'
                }`}
              >
                {LANGUAGES.map(lang => (
                  <option key={lang.code} value={lang.code}>{lang.label}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-30">
                ▼
              </div>
            </div>

            {user && (
              <button 
                onClick={logout}
                className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  user?.role === UserRole.DOCTOR 
                    ? 'bg-white/5 hover:bg-white/10 text-white' 
                    : 'bg-black/5 hover:bg-black/10 text-slate-900'
                }`}
              >
                {strings.logout}
              </button>
            )}
          </div>
        </nav>

        <main className="max-w-7xl mx-auto p-4 sm:p-8">
          <Routes>
            <Route 
              path="/" 
              element={
                !user ? <LoginGate onLogin={login} strings={strings} /> : 
                user.role === UserRole.PATIENT ? 
                <PatientPortal 
                  user={user} 
                  appointments={appointments.filter(a => a.patientId === user.id)}
                  addAppointment={addAppointment}
                  addMessage={addMessage}
                  language={language}
                /> : 
                <DoctorPortal 
                  user={user} 
                  appointments={appointments.filter(a => a.doctorId === user.id)}
                  updateAppointment={updateAppointment}
                  addMessage={addMessage}
                  language={language}
                />
              } 
            />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

interface LoginGateProps {
  onLogin: (role: UserRole, data: any) => void;
  strings: any;
}

const LoginGate: React.FC<LoginGateProps> = ({ onLogin, strings }) => {
  const [activeTab, setActiveTab] = useState<UserRole>(UserRole.PATIENT);
  const [formData, setFormData] = useState({ name: '', phone: '', username: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === UserRole.PATIENT) {
      if (formData.name && formData.phone) onLogin(UserRole.PATIENT, formData);
    } else {
      const doctor = DOCTORS.find(d => d.username === formData.username);
      if (doctor) {
        onLogin(UserRole.DOCTOR, { ...formData, name: doctor.name });
      } else {
        alert("Invalid staff username. Try 'sarah' or 'james'.");
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 sm:py-20 animate-in fade-in slide-in-from-bottom-12 duration-1000">
      <div className="w-full max-w-md bg-white p-8 sm:p-12 rounded-[3rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.1)] border border-slate-100">
        <div className="text-center mb-10">
          <div className={`w-20 h-20 mx-auto mb-6 rounded-[2rem] flex items-center justify-center text-4xl shadow-2xl animate-float ${
            activeTab === UserRole.PATIENT ? 'bg-blue-600' : 'bg-slate-900'
          }`}>
            {activeTab === UserRole.PATIENT ? '🏥' : '👨‍⚕️'}
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Welcome to MediQ</h2>
          <p className="text-sm text-slate-500 font-medium">Please sign in to your dashboard</p>
        </div>

        <div className="flex gap-2 p-1.5 bg-slate-100 rounded-[1.5rem] mb-8">
          <button 
            onClick={() => setActiveTab(UserRole.PATIENT)}
            className={`flex-1 py-3.5 rounded-[1.25rem] text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === UserRole.PATIENT 
                ? 'bg-white shadow-xl text-blue-600' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {strings.patientPortal}
          </button>
          <button 
            onClick={() => setActiveTab(UserRole.DOCTOR)}
            className={`flex-1 py-3.5 rounded-[1.25rem] text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === UserRole.DOCTOR 
                ? 'bg-slate-900 shadow-xl text-indigo-400' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {strings.doctorPortal}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {activeTab === UserRole.PATIENT ? (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 mb-2.5 ml-2">Full Name</label>
                <input 
                  type="text" required placeholder="John Doe"
                  className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all text-sm font-medium"
                  value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 mb-2.5 ml-2">Phone Number</label>
                <input 
                  type="tel" required placeholder="+91 9876543210"
                  className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all text-sm font-medium"
                  value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-[0.15em] text-slate-400 mb-2.5 ml-2">Staff ID / Username</label>
              <input 
                type="text" required placeholder="e.g. sarah"
                className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all text-sm font-medium"
                value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})}
              />
              <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">Available Demo Accounts</p>
                <div className="flex flex-wrap gap-2">
                  {DOCTORS.map(d => (
                    <span key={d.username} className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600">{d.username}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <button 
            type="submit"
            className={`w-full py-5 rounded-2xl text-white text-xs font-black uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-[0.98] transform hover:-translate-y-1 ${
              activeTab === UserRole.PATIENT 
                ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/25' 
                : 'bg-slate-900 hover:bg-black shadow-slate-900/25'
            }`}
          >
            Continue to Dashboard
          </button>
        </form>
      </div>
    </div>
  );
};

export default App;