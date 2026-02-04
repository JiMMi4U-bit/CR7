
import React, { useState, useRef, useEffect } from 'react';
import { User, Appointment, Message, Language, UserRole, Prescription } from '../types';
import { UI_STRINGS } from '../constants';
import { simplifyPrescription } from '../services/geminiService';

interface ChatRoomProps {
  appointment: Appointment;
  user: User;
  onSendMessage: (msg: Message) => void;
  language: Language;
}

const ChatRoom: React.FC<ChatRoomProps> = ({ appointment, user, onSendMessage, language }) => {
  const [inputText, setInputText] = useState('');
  const [isPrescriptionModal, setIsPrescriptionModal] = useState(false);
  const [rxForm, setRxForm] = useState<Prescription>({
    medication: '', dosage: '', frequency: '', duration: '', notes: ''
  });
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [simplifiedTexts, setSimplifiedTexts] = useState<Record<string, string>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const strings = UI_STRINGS[language];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [appointment.messages]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    const msg: Message = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      senderName: user.name,
      text: inputText,
      timestamp: Date.now(),
      type: 'text'
    };
    onSendMessage(msg);
    setInputText('');
  };

  const handleIssueRx = () => {
    const msg: Message = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      senderName: user.name,
      text: `Prescription: ${rxForm.medication}`,
      timestamp: Date.now(),
      type: 'prescription',
      prescriptionData: { ...rxForm }
    };
    onSendMessage(msg);
    setIsPrescriptionModal(false);
    setRxForm({ medication: '', dosage: '', frequency: '', duration: '', notes: '' });
  };

  const explainWithAI = async (msg: Message) => {
    if (!msg.prescriptionData) return;
    setExplainingId(msg.id);
    try {
      const text = `${msg.prescriptionData.medication} - ${msg.prescriptionData.dosage}, ${msg.prescriptionData.frequency}. ${msg.prescriptionData.notes}`;
      const simplified = await simplifyPrescription(text);
      setSimplifiedTexts(prev => ({ ...prev, [msg.id]: simplified }));
    } catch (e) {
      console.error(e);
    } finally {
      setExplainingId(null);
    }
  };

  return (
    <div className={`flex flex-col h-full rounded-[2rem] overflow-hidden ${user.role === UserRole.DOCTOR ? 'bg-slate-900/30' : 'bg-white shadow-xl border border-slate-100'}`}>
      <div className="p-4 border-b border-white/10 flex justify-between items-center px-6">
        <h3 className="font-bold text-sm tracking-wide">{strings.chat}</h3>
        {user.role === UserRole.DOCTOR && (
          <button 
            onClick={() => setIsPrescriptionModal(true)}
            className="px-4 py-1.5 bg-indigo-600 text-white text-[10px] font-black uppercase rounded-lg hover:bg-indigo-500 transition-all"
          >
            {strings.issuePrescription}
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
        {appointment.messages.length === 0 && (
          <div className="text-center py-10 text-slate-500 text-xs italic">
            Connection secure. Start your consultation.
          </div>
        )}
        {appointment.messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex flex-col ${msg.senderId === user.id ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2`}
          >
            <div className="flex items-center gap-2 mb-1 px-1">
              <span className="text-[10px] font-bold opacity-40 uppercase">{msg.senderName}</span>
              <span className="text-[8px] opacity-30">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            {msg.type === 'prescription' ? (
              <div className="max-w-[85%] bg-white border-2 border-dashed border-indigo-200 rounded-3xl p-6 text-slate-800 shadow-lg relative">
                <div className="absolute -top-3 -left-3 bg-indigo-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-serif font-black shadow-lg">Rx</div>
                <div className="space-y-3">
                  <h4 className="text-xl font-extrabold text-indigo-700">{msg.prescriptionData?.medication}</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold text-slate-600">
                    <div className="bg-slate-50 p-2 rounded-lg">Dosage: {msg.prescriptionData?.dosage}</div>
                    <div className="bg-slate-50 p-2 rounded-lg">Freq: {msg.prescriptionData?.frequency}</div>
                  </div>
                  <p className="text-[10px] leading-relaxed text-slate-500 italic border-t pt-3 border-slate-100">Notes: {msg.prescriptionData?.notes}</p>
                  
                  {user.role === UserRole.PATIENT && (
                    <div className="pt-2">
                      {simplifiedTexts[msg.id] ? (
                        <div className="bg-emerald-50 text-emerald-800 text-[11px] p-4 rounded-xl border border-emerald-100 animate-in zoom-in-95">
                          <h5 className="font-black uppercase text-[9px] mb-2 text-emerald-600">AI Explainer</h5>
                          <div className="whitespace-pre-wrap">{simplifiedTexts[msg.id]}</div>
                        </div>
                      ) : (
                        <button 
                          onClick={() => explainWithAI(msg)}
                          disabled={explainingId === msg.id}
                          className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-600 text-white text-[10px] font-black rounded-xl hover:bg-emerald-500 transition-all"
                        >
                          {explainingId === msg.id ? strings.explaining : strings.explainPrescription}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className={`max-w-[75%] px-5 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                msg.senderId === user.id 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
              }`}>
                {msg.text}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-white/10 flex gap-2">
        <input 
          type="text"
          className={`flex-1 px-5 py-3 rounded-2xl text-sm outline-none transition-all ${
            user.role === UserRole.DOCTOR ? 'bg-slate-800 text-white focus:ring-1 focus:ring-indigo-500' : 'bg-slate-50 focus:ring-1 focus:ring-blue-500'
          }`}
          placeholder={strings.typeMessage}
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
        />
        <button 
          onClick={handleSend}
          className={`px-6 py-3 rounded-2xl text-white font-bold text-sm transition-all active:scale-95 ${
            user.role === UserRole.DOCTOR ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {strings.send}
        </button>
      </div>

      {/* Prescription Modal */}
      {isPrescriptionModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in-95 duration-300">
            <h3 className="text-2xl font-black mb-6 text-slate-800">New Prescription</h3>
            <div className="space-y-4">
              <input 
                className="w-full px-5 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500" 
                placeholder="Medicine Name (e.g. Paracetamol 500mg)"
                value={rxForm.medication} onChange={e => setRxForm({...rxForm, medication: e.target.value})}
              />
              <div className="grid grid-cols-2 gap-4">
                <input 
                  className="w-full px-5 py-3 rounded-xl border border-slate-200 outline-none" 
                  placeholder="Dosage" 
                  value={rxForm.dosage} onChange={e => setRxForm({...rxForm, dosage: e.target.value})}
                />
                <input 
                  className="w-full px-5 py-3 rounded-xl border border-slate-200 outline-none" 
                  placeholder="Frequency"
                  value={rxForm.frequency} onChange={e => setRxForm({...rxForm, frequency: e.target.value})}
                />
              </div>
              <input 
                className="w-full px-5 py-3 rounded-xl border border-slate-200 outline-none" 
                placeholder="Duration (e.g. 5 days)"
                value={rxForm.duration} onChange={e => setRxForm({...rxForm, duration: e.target.value})}
              />
              <textarea 
                className="w-full px-5 py-3 rounded-xl border border-slate-200 outline-none h-24 resize-none" 
                placeholder="Additional Notes..."
                value={rxForm.notes} onChange={e => setRxForm({...rxForm, notes: e.target.value})}
              />
              
              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setIsPrescriptionModal(false)}
                  className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleIssueRx}
                  className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl hover:bg-indigo-700 transition-all"
                >
                  Issue Prescription
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatRoom;
