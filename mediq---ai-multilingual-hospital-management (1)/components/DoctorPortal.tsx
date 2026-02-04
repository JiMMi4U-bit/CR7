
import React, { useState } from 'react';
import { User, Appointment, Language, AppointmentStatus, HealthStatus, Message } from '../types';
import { UI_STRINGS, HEALTH_COLORS } from '../constants';
import ChatRoom from './ChatRoom';

interface DoctorPortalProps {
  user: User;
  appointments: Appointment[];
  updateAppointment: (id: string, updates: Partial<Appointment>) => void;
  addMessage: (id: string, msg: Message) => void;
  language: Language;
}

const DoctorPortal: React.FC<DoctorPortalProps> = ({ user, appointments, updateAppointment, addMessage, language }) => {
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const strings = UI_STRINGS[language];

  const selectedApt = appointments.find(a => a.id === selectedAppointmentId);

  return (
    <div className="flex gap-8 h-[calc(100vh-140px)] animate-in fade-in duration-500">
      {/* Sidebar List */}
      <div className="w-80 flex flex-col glass-dark rounded-[2rem] overflow-hidden border border-slate-800">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-indigo-400">Queue Management</h2>
          <p className="text-xs text-slate-500 font-medium">Hello, {user.name}</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3 dark-scrollbar">
          {appointments.length === 0 ? (
            <div className="py-10 text-center text-slate-600 text-sm">No patients in queue</div>
          ) : (
            appointments.map(apt => (
              <button
                key={apt.id}
                onClick={() => setSelectedAppointmentId(apt.id)}
                className={`w-full text-left p-4 rounded-2xl transition-all border ${
                  selectedAppointmentId === apt.id 
                    ? 'bg-slate-800 border-indigo-500 shadow-indigo-900/20 shadow-lg' 
                    : 'bg-transparent border-slate-800 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold">{apt.patientName}</span>
                  <div className={`w-2 h-2 rounded-full ${HEALTH_COLORS[apt.healthStatus]}`} />
                </div>
                <div className="flex justify-between items-center text-[10px] font-black uppercase opacity-50">
                  <span>{apt.timeSlot}</span>
                  <span>{apt.status}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 glass-dark rounded-[2rem] border border-slate-800 overflow-hidden flex flex-col">
        {selectedApt ? (
          <div className="flex-1 flex flex-col">
            <div className="p-8 border-b border-slate-800 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-extrabold text-white">{selectedApt.patientName}</h2>
                <p className="text-indigo-400 text-sm font-semibold">{selectedApt.symptoms}</p>
              </div>

              <div className="flex gap-4 items-center">
                <div className="flex gap-2">
                  {Object.values(HealthStatus).map(status => (
                    <button
                      key={status}
                      onClick={() => updateAppointment(selectedApt.id, { healthStatus: status })}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                        selectedApt.healthStatus === status 
                          ? `${HEALTH_COLORS[status]} text-white shadow-lg` 
                          : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <select
                  value={selectedApt.status}
                  onChange={(e) => updateAppointment(selectedApt.id, { status: e.target.value as AppointmentStatus })}
                  className="bg-slate-800 border-none rounded-xl text-xs font-bold px-4 py-2 focus:ring-2 focus:ring-indigo-500"
                >
                  {Object.values(AppointmentStatus).map(s => (
                    <option key={s} value={s}>{s.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 p-8 grid grid-cols-3 gap-8 overflow-hidden">
              {/* Clinical Info */}
              <div className="space-y-6">
                <div className="bg-slate-900/50 p-5 rounded-2xl border border-slate-800">
                  <h4 className="text-xs font-black uppercase tracking-widest text-indigo-400 mb-3">AI Clinical Insight</h4>
                  {selectedApt.triage ? (
                    <div className="space-y-3">
                      <p className="text-sm leading-relaxed text-slate-300">{selectedApt.triage.explanation}</p>
                      <div className="pt-3 border-t border-slate-800">
                        <p className="text-[10px] font-bold text-slate-500 mb-2 uppercase">Recommended Preparation</p>
                        <ul className="text-xs space-y-2 list-disc pl-4 text-slate-400">
                          {selectedApt.triage.prepQuestions.map((q, i) => <li key={i}>{q}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 italic">No triage data available</p>
                  )}
                </div>
              </div>

              {/* Chat Area */}
              <div className="col-span-2 flex flex-col overflow-hidden">
                <ChatRoom 
                  appointment={selectedApt} 
                  user={user} 
                  onSendMessage={(msg) => addMessage(selectedApt.id, msg)} 
                  language={language}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-600 opacity-50 space-y-4">
            <div className="text-8xl">🧬</div>
            <p className="font-bold text-xl">Select a patient to start consultation</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorPortal;
