
import React, { useState } from 'react';
import { User, Appointment, Language, AppointmentStatus, HealthStatus, Message } from '../types';
import { UI_STRINGS, DOCTORS, TIME_SLOTS } from '../constants';
import { analyzeSymptoms } from '../services/geminiService';
import ChatRoom from './ChatRoom';
import PharmacyAssistant from './PharmacyAssistant';

interface PatientPortalProps {
  user: User;
  appointments: Appointment[];
  addAppointment: (apt: Appointment) => void;
  addMessage: (id: string, msg: Message) => void;
  language: Language;
}

const PatientPortal: React.FC<PatientPortalProps> = ({ user, appointments, addAppointment, addMessage, language }) => {
  const [view, setView] = useState<'dashboard' | 'booking' | 'chat' | 'pharmacy'>('dashboard');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [newApt, setNewApt] = useState({
    doctorId: DOCTORS[0].id,
    date: new Date().toISOString().split('T')[0],
    timeSlot: TIME_SLOTS[0],
    symptoms: '',
    triage: undefined as any
  });

  const strings = UI_STRINGS[language];

  const handleTriage = async () => {
    if (!newApt.symptoms || newApt.symptoms.length < 10) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeSymptoms(newApt.symptoms);
      setNewApt(prev => ({ ...prev, triage: result }));
      // Auto-suggest doctor based on specialization
      const matchedDoctor = DOCTORS.find(d => 
        d.specialization.toLowerCase().includes(result.specialization.toLowerCase())
      ) || DOCTORS[0];
      setNewApt(prev => ({ ...prev, doctorId: matchedDoctor.id }));
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const submitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const doctor = DOCTORS.find(d => d.id === newApt.doctorId)!;
    const apt: Appointment = {
      id: Math.random().toString(36).substr(2, 9),
      patientId: user.id,
      patientName: user.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      date: newApt.date,
      timeSlot: newApt.timeSlot,
      symptoms: newApt.symptoms,
      triage: newApt.triage,
      status: AppointmentStatus.PENDING,
      healthStatus: HealthStatus.FAIR,
      messages: []
    };
    addAppointment(apt);
    setView('dashboard');
  };

  const selectedApt = appointments.find(a => a.id === selectedAppointmentId);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Tabs */}
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
        {[
          { id: 'dashboard', label: strings.myAppointments, icon: '📅' },
          { id: 'booking', label: strings.newAppointment, icon: '➕' },
          { id: 'pharmacy', label: strings.pharmacyTitle, icon: '💊' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setView(tab.id as any)}
            className={`whitespace-nowrap flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all ${
              view === tab.id ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'dashboard' && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {appointments.length === 0 ? (
            <div className="col-span-full py-20 text-center">
              <div className="text-6xl mb-4">🩺</div>
              <h3 className="text-xl font-bold text-slate-400">No appointments yet</h3>
              <button 
                onClick={() => setView('booking')}
                className="mt-4 text-blue-600 font-bold hover:underline"
              >
                Book your first consultation
              </button>
            </div>
          ) : (
            appointments.map(apt => (
              <div key={apt.id} className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 hover:shadow-xl transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    apt.status === AppointmentStatus.PENDING ? 'bg-amber-100 text-amber-700' : 
                    apt.status === AppointmentStatus.CONFIRMED ? 'bg-green-100 text-green-700' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {apt.status}
                  </div>
                  <span className="text-xs font-bold text-slate-400">{apt.date}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-800">{apt.doctorName}</h3>
                <p className="text-sm text-slate-500 mb-4">{apt.timeSlot}</p>
                
                {apt.triage && (
                  <div className="bg-blue-50 p-3 rounded-xl mb-4 flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700">{strings.urgency}: {apt.triage.urgency}</span>
                    <span className="text-[10px] text-blue-500 font-medium">{apt.triage.specialization}</span>
                  </div>
                )}

                <button 
                  onClick={() => { setSelectedAppointmentId(apt.id); setView('chat'); }}
                  className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-bold opacity-0 group-hover:opacity-100 transition-all"
                >
                  {strings.chat}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {view === 'booking' && (
        <div className="max-w-2xl mx-auto bg-white rounded-[2.5rem] p-10 shadow-xl border border-slate-100 animate-in zoom-in-95 duration-300">
          <h2 className="text-3xl font-extrabold mb-8">{strings.bookAppointment}</h2>
          <form onSubmit={submitBooking} className="space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">{strings.recommended}</label>
              <textarea 
                className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none h-32 resize-none"
                placeholder={strings.symptomsPlaceholder}
                value={newApt.symptoms}
                onChange={e => setNewApt({...newApt, symptoms: e.target.value})}
                onBlur={handleTriage}
              />
              {isAnalyzing && (
                <div className="flex items-center gap-2 mt-2 text-blue-600 animate-pulse">
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                  <span className="text-xs font-bold">{strings.triageLoading}</span>
                </div>
              )}
            </div>

            {newApt.triage && (
              <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-bold text-emerald-800">AI Triage Summary</h4>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                    newApt.triage.urgency === 'High' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                  }`}>
                    {newApt.triage.urgency} Priority
                  </span>
                </div>
                <p className="text-xs text-emerald-700 leading-relaxed">{newApt.triage.explanation}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">{strings.doctor}</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200"
                  value={newApt.doctorId}
                  onChange={e => setNewApt({...newApt, doctorId: e.target.value})}
                >
                  {DOCTORS.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">{strings.date}</label>
                <input 
                  type="date"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200"
                  value={newApt.date}
                  onChange={e => setNewApt({...newApt, date: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">{strings.time}</label>
              <div className="grid grid-cols-4 gap-2">
                {TIME_SLOTS.slice(0, 12).map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setNewApt({...newApt, timeSlot: slot})}
                    className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${
                      newApt.timeSlot === slot ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl hover:bg-blue-700 transition-all active:scale-95"
            >
              Confirm Booking
            </button>
          </form>
        </div>
      )}

      {view === 'chat' && selectedApt && (
        <ChatRoom 
          appointment={selectedApt} 
          user={user} 
          onSendMessage={(msg) => addMessage(selectedApt.id, msg)} 
          language={language}
        />
      )}

      {view === 'pharmacy' && (
        <PharmacyAssistant language={language} />
      )}
    </div>
  );
};

export default PatientPortal;
